import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { Send, Hash, User, LogOut } from 'lucide-react';

const socket = io.connect("http://localhost:3001");

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [username, setUsername] = useState(localStorage.getItem('username') || "");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  // Auth Logic
  const handleAuth = async () => {
    const endpoint = isRegistering ? '/api/register' : '/api/login';
    const response = await fetch(`http://localhost:3001${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();

    if (data.status === 'ok') {
      if (isRegistering) {
        alert("Registration successful! Please login.");
        setIsRegistering(false);
      } else {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        setIsLoggedIn(true);
      }
    } else {
      alert(data.error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.reload();
  };

  // Chat Logic
  useEffect(() => {
    socket.on("chat_history", (history) => setMessages(history));
    socket.on("receive_message", (data) => setMessages((prev) => [...prev, data]));
    return () => socket.off();
  }, []);

  const handleSend = () => {
    if (message.trim()) {
      const msgData = { text: message, sender: username, time: new Date().toLocaleTimeString() };
      socket.emit("send_message", msgData);
      setMessages((prev) => [...prev, msgData]);
      setMessage("");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900 p-8 rounded-2xl shadow-2xl w-full max-w-md border border-slate-800">
          <h2 className="text-3xl font-bold text-white mb-2 text-center">VChat</h2>
          <p className="text-slate-400 text-center mb-8">{isRegistering ? 'Create an account' : 'Welcome back!'}</p>
          
          <input type="text" placeholder="Username" className="w-full p-3 mb-4 bg-slate-800 rounded-lg text-white border border-slate-700 focus:border-blue-500 outline-none" onChange={(e) => setUsername(e.target.value)} />
          <input type="password" placeholder="Password" className="w-full p-3 mb-6 bg-slate-800 rounded-lg text-white border border-slate-700 focus:border-blue-500 outline-none" onChange={(e) => setPassword(e.target.value)} />
          
          <button onClick={handleAuth} className="w-full bg-blue-600 hover:bg-blue-500 text-white p-3 rounded-lg font-bold transition-all">
            {isRegistering ? 'Sign Up' : 'Login'}
          </button>
          
          <p className="text-slate-500 text-center mt-6 text-sm">
            {isRegistering ? 'Already have an account?' : "Don't have an account?"} 
            <span className="text-blue-400 cursor-pointer ml-1 hover:underline" onClick={() => setIsRegistering(!isRegistering)}>
              {isRegistering ? 'Login' : 'Register'}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      {/* Sidebar - Same as before but with Logout */}
      <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
        <div className="p-6 font-bold text-2xl text-blue-500 tracking-tight">VChat</div>
        <div className="flex-1 p-4">
            <div className="flex items-center gap-3 p-2 text-slate-300 hover:bg-slate-800 rounded-lg cursor-pointer transition-all"><Hash size={18}/> general</div>
        </div>
        <div className="p-4 bg-slate-900/50 flex items-center justify-between border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center font-bold">{username[0]?.toUpperCase()}</div>
            <span className="font-medium">{username}</span>
          </div>
          <button onClick={handleLogout} className="text-slate-500 hover:text-red-400"><LogOut size={18}/></button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        <header className="p-5 border-b border-slate-800 bg-slate-950/50 backdrop-blur-md flex items-center justify-between">
            <span className="font-semibold text-slate-200"># general</span>
        </header>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.sender === username ? "items-end" : "items-start"}`}>
                <span className="text-xs text-slate-500 mb-1 ml-1">{msg.sender}</span>
                <div className={`max-w-md px-4 py-2 rounded-2xl shadow-sm ${msg.sender === username ? "bg-blue-600 text-white rounded-tr-none" : "bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700"}`}>
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                </div>
            </div>
          ))}
        </div>

        <div className="p-6">
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 focus-within:border-blue-500 transition-all shadow-lg">
            <input 
              type="text" 
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={`Message #general`} 
              className="flex-1 bg-transparent border-none focus:outline-none text-white placeholder-slate-500"
            />
            <button onClick={handleSend} className="bg-blue-600 p-2 rounded-lg text-white hover:bg-blue-500 transition-all">
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;