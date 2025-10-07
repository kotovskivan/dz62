const express=require('express');
const path=require('path');
const fs=require('fs');
const app=express();
const cookieParser=require('cookie-parser');
const jwt=require('jsonwebtoken');
const SECRET=process.env.JWT_SECRET||'dz62_secret';
const users=JSON.parse(fs.readFileSync(path.join(__dirname,'data','users.json'),'utf-8'));
const articles=JSON.parse(fs.readFileSync(path.join(__dirname,'data','articles.json'),'utf-8'));
app.set('views',path.join(__dirname,'views'));
app.engine('pug',require('pug').__express);
app.engine('ejs',require('ejs').__express);
app.use('/public',express.static(path.join(__dirname,'public')));
app.use(cookieParser());
app.use((req,res,next)=>{res.locals.isAuth=Boolean(req.cookies.token);next();});
app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use((req,res,next)=>{res.locals.theme=req.cookies.theme||'light';next();});
app.use('/favicon.ico',express.static(path.join(__dirname,'public','favicon.ico')));
app.get('/',(req,res)=>{res.redirect('/articles')});
app.get('/theme/:mode',(req,res)=>{const t=req.params.mode==='dark'?'dark':'light';res.cookie('theme',t,{maxAge:30*24*60*60*1000});res.redirect('back');});
app.get('/users',(req,res)=>{res.render('users.pug',{title:'Користувачі',users})});
app.get('/users/:userId',(req,res)=>{
  const id=parseInt(req.params.userId,10);
  const user=users.find(u=>u.id===id);
  if(!user){return res.status(404).render('error.pug',{title:'404',message:'Користувача не знайдено'})}
  const userArticles=articles.filter(a=>a.authorId===id);
  res.render('user.pug',{title:user.name,user,articles:userArticles});
});
app.get('/articles',(req,res)=>{res.render('articles.ejs',{title:'Статті',articles,users,theme:res.locals.theme})});
app.get('/articles/:slug',(req,res)=>{
  const art=articles.find(a=>a.slug===req.params.slug);
  if(!art){return res.status(404).render('error.pug',{title:'404',message:'Статтю не знайдено'})}
  const author=users.find(u=>u.id===art.authorId);
  const related=articles.filter(a=>a.slug!==art.slug).slice(0,3);
  res.render('article.ejs',{title:art.title,article:art,author,related,users,theme:res.locals.theme});
});

function authMiddleware(req,res,next){
  const token=req.cookies.token;
  if(!token){return res.status(401).json({message:'Немає токена'})}
  try{req.user=jwt.verify(token,SECRET);next()}catch(e){return res.status(403).json({message:'Недійсний токен'})}
}
app.post('/register',(req,res)=>{
  const {username}=req.body;
  if(!username){return res.status(400).json({message:'Вкажіть username'})}
  const token=jwt.sign({username},SECRET,{expiresIn:'2h'});
  res.cookie('token',token,{httpOnly:true,sameSite:'lax'});
  res.json({message:'Реєстрація успішна'});
});
app.post('/login',(req,res)=>{
  const {username}=req.body;
  if(!username){return res.status(400).json({message:'Вкажіть username'})}
  const token=jwt.sign({username},SECRET,{expiresIn:'2h'});
  res.cookie('token',token,{httpOnly:true,sameSite:'lax'});
  res.json({message:'Вхід успішний'});
});
app.get('/logout',(req,res)=>{res.clearCookie('token');res.redirect('/')});
app.get('/protected',authMiddleware,(req,res)=>{res.json({message:'Захищений маршрут',user:req.user})});
app.get('/profile',authMiddleware,(req,res)=>{res.render('profile.ejs',{title:'Профіль',user:req.user,theme:res.locals.theme})});

app.use((req,res)=>{res.status(404).render('error.pug',{title:'404',message:'Сторінку не знайдено'})});
if(require.main===module){const port=process.env.PORT||3000;app.listen(port,()=>console.log('http://localhost:'+port))}
module.exports=app;
