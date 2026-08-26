import { useEffect, useState } from "react";
import { Link, Routes, Route, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api from "./api.js";

const API_ROOT = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000";

function Nav() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  return <nav><Link className="brand" to="/">ConnectHub</Link><div><Link to="/">Feed</Link>{user && <Link to="/messages">Messages</Link>}{user && <Link to="/analytics">Analytics</Link>}{user ? <Link to={`/profile/${user.username}`}>Profile</Link> : <Link to="/login">Login</Link>}</div></nav>;
}

function Auth({ mode }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name:"", username:"", email:"", password:"" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch (e) { setError(e.response?.data?.message || "Request failed"); }
  }

  return <main className="center"><form className="panel form" onSubmit={submit}><h2>{mode === "login" ? "Welcome back" : "Join ConnectHub"}</h2>{mode === "register" && <input placeholder="Name" required onChange={e=>setForm({...form,name:e.target.value})}/>} {mode === "register" && <input placeholder="Username" required onChange={e=>setForm({...form,username:e.target.value})}/>}<input type="email" placeholder="Email" required onChange={e=>setForm({...form,email:e.target.value})}/><input type="password" placeholder="Password" required minLength="6" onChange={e=>setForm({...form,password:e.target.value})}/>{error&&<p className="error">{error}</p>}<button>{mode==="login"?"Login":"Register"}</button><Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create account":"Already have an account?"}</Link></form></main>;
}

function Feed() {
  const [posts,setPosts]=useState([]);
  const [caption,setCaption]=useState("");
  const [file,setFile]=useState(null);

  async function load(){ try{const {data}=await api.get("/posts");setPosts(data)}catch{}} 
  useEffect(()=>{load()},[]);

  async function createPost(e){
    e.preventDefault();
    const fd=new FormData(); fd.append("caption",caption); if(file)fd.append("media",file);
    await api.post("/posts",fd); setCaption("");setFile(null);load();
  }
  async function like(id){await api.post(`/posts/${id}/like`);load()}
  async function comment(id){
    const text=prompt("Write a comment:");
    if(text) {await api.post(`/posts/${id}/comments`,{text});load()}
  }

  return <main><section className="hero"><h1>Your social world.</h1><p>Share moments, connect with people, message in real time and track engagement.</p></section>
  <form className="panel composer" onSubmit={createPost}><textarea placeholder="What's happening?" value={caption} onChange={e=>setCaption(e.target.value)}/><div><input type="file" accept="image/*,video/*" onChange={e=>setFile(e.target.files[0])}/><button>Publish</button></div></form>
  <div className="feed">{posts.map(p=><article className="post" key={p._id}><div className="posthead"><b>@{p.author.username}</b><span>{new Date(p.createdAt).toLocaleString()}</span></div>{p.caption&&<p>{p.caption}</p>}{p.mediaUrl&&<img className="media" src={`${API_ROOT}${p.mediaUrl}`} />}{p.mediaType==="video"&&<video className="media" controls src={`${API_ROOT}${p.mediaUrl}`}/>}<div className="actions"><button onClick={()=>like(p._id)}>♥ {p.likes.length}</button><button onClick={()=>comment(p._id)}>💬 {p.comments.length}</button></div>{p.comments.slice(-3).map((c,i)=><p className="comment" key={i}><b>@{c.user.username}</b> {c.text}</p>)}</article>)}</div></main>
}

function Profile({username}) {
  const [profile,setProfile]=useState(null); const [q,setQ]=useState("");
  const me=JSON.parse(localStorage.getItem("user")||"null");
  useEffect(()=>{api.get(`/users/${username}`).then(r=>setProfile(r.data))},[username]);
  if(!profile)return <main>Loading...</main>;
  async function follow(){await api.post(`/users/${profile._id}/follow`);setProfile((p)=>({...p,followers:p.followers.length+(p.followers.some(x=>x===me?.id)?-1:1)}))}
  return <main><section className="profile panel"><div className="avatar">{profile.username[0].toUpperCase()}</div><h2>{profile.name}</h2><p>@{profile.username}</p><p>{profile.bio||"No bio yet."}</p><div className="stats"><span><b>{profile.followers.length}</b> followers</span><span><b>{profile.following.length}</b> following</span></div>{me&&me.username!==profile.username&&<button onClick={follow}>Follow / Unfollow</button>}</section></main>
}

function Analytics(){
  const [a,setA]=useState(null);
  useEffect(()=>{api.get("/analytics/me").then(r=>setA(r.data))},[]);
  if(!a)return <main>Loading analytics...</main>;
  return <main><h2>Engagement Analytics</h2><div className="analytics">{Object.entries(a).map(([k,v])=><div className="metric" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div><section className="panel"><h3>Engagement overview</h3><p>Your engagement score combines likes and comments received on your posts.</p></section></main>
}

function Messages(){
  const user=JSON.parse(localStorage.getItem("user")||"null");
  const [receiver,setReceiver]=useState("");const [text,setText]=useState("");const [messages,setMessages]=useState([]);
  const [socket]=useState(()=>io(API_ROOT,{auth:{token:localStorage.getItem("token")}}));
  const conversationId=[user?.id,receiver].sort().join("-");
  useEffect(()=>{if(receiver)socket.emit("joinConversation",conversationId);socket.on("message",m=>setMessages(x=>[...x,m]));return()=>socket.disconnect()},[receiver]);
  function send(){if(!receiver||!text.trim())return;socket.emit("sendMessage",{conversationId,receiverId:receiver,text});setText("")}
  return <main><h2>Real-time Messages</h2><section className="panel"><input placeholder="Receiver user ID" value={receiver} onChange={e=>setReceiver(e.target.value)}/><div className="messages">{messages.map(m=><p key={m._id}><b>{m.sender===user?.id?"You":"Them"}:</b> {m.text}</p>)}</div><div className="messagebar"><input placeholder="Message..." value={text} onChange={e=>setText(e.target.value)}/><button onClick={send}>Send</button></div><small>For a demo, use another registered user's MongoDB user ID as the receiver.</small></section></main>
}

export default function App(){
  return <><Nav/><Routes><Route path="/" element={<Feed/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/profile/:username" element={<ProfileRoute/>}/><Route path="/analytics" element={<Analytics/>}/><Route path="/messages" element={<Messages/>}/></Routes><footer>ConnectHub • Social Media Dashboard</footer></>
}
function ProfileRoute(){const username=location.pathname.split("/").pop();return <Profile username={username}/>;}
