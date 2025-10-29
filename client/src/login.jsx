import React, { useState } from 'react'


export default function Login({ onLogin }){
const [username, setUsername] = useState('')
async function submit(e){
e.preventDefault();
const r = await fetch('http://localhost:4000/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ username }) });
const data = await r.json();
onLogin(data.token, { userId: data.userId, username: data.username });
}
return (
<form onSubmit={submit} className="p-4">
<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter username" />
<button type="submit">Login</button>
</form>
)
}