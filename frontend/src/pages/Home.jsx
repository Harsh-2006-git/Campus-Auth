import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      navigate('/login');
    } else {
      setUser(JSON.parse(userData));
    }
  }, [navigate]);

  const handleLogout = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await fetch('http://localhost:3031/api/auth/passkey/revoke', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Proceed with client logout even if revoke call fails
      }
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('passkey');
    localStorage.removeItem('temp_user');
    localStorage.removeItem('temp_token');
    window.dispatchEvent(new Event('auth-change'));
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
      {/* Animated Orbs */}
      <div className="absolute w-[400px] h-[400px] bg-accentPrimary/40 rounded-full blur-[80px] -top-24 -left-24 animate-float z-0"></div>
      <div className="absolute w-[300px] h-[300px] bg-accentSecondary/30 rounded-full blur-[80px] -bottom-12 -right-12 animate-float-delay z-0"></div>

      <div className="relative z-10 w-full max-w-6xl">
        <header className="flex justify-between items-center bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] px-8 py-6 mb-12">
          <div className="flex items-center gap-4">
            <img 
              src={user.picture || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
              alt="Profile" 
              className="w-12 h-12 rounded-full border-2 border-accentPrimary object-cover" 
            />
            <div>
              <h3 className="text-lg font-semibold leading-tight">{user.name}</h3>
              <p className="text-textSecondary text-sm">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-6 py-2.5 rounded-xl font-medium transition-all duration-200 hover:scale-105 cursor-pointer"
          >
            Sign Out
          </button>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] p-8 flex flex-col gap-4 transition-transform hover:-translate-y-1 duration-300">
            <h4 className="text-textSecondary font-medium text-sm mt-1 uppercase tracking-wider">Total Sessions</h4>
            <h2 className="text-4xl font-bold">1,024</h2>
          </div>
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] p-8 flex flex-col gap-4 transition-transform hover:-translate-y-1 duration-300">
            <h4 className="text-textSecondary font-medium text-sm mt-1 uppercase tracking-wider">Active Projects</h4>
            <h2 className="text-4xl font-bold">12</h2>
          </div>
          <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.1)] p-8 flex flex-col gap-4 transition-transform hover:-translate-y-1 duration-300">
            <h4 className="text-textSecondary font-medium text-sm mt-1 uppercase tracking-wider">Performance</h4>
            <h2 className="text-4xl font-bold bg-gradient-to-tr from-accentPrimary to-accentSecondary bg-clip-text text-transparent">
              98.5%
            </h2>
          </div>
        </main>
      </div>
    </div>
  );
}
