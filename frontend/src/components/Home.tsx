import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';

export const Home: React.FC = () => {
  const { socket } = useSocket();
  const [name, setName] = useState('');
  const [isGuest] = useState(true);

  const handleJoin = () => {
    if (socket && name) {
      // Emit join event
      socket.emit('join_game', { name, isGuest });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#2c3e50', color: 'white' }}>
      <h1>Grab Area Game</h1>
      <div style={{ padding: '20px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
        <input
          type="text"
          placeholder="Enter Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '10px', fontSize: '16px', borderRadius: '5px', border: 'none', marginBottom: '10px', width: '200px' }}
        />
        <br />
        <button
          onClick={handleJoin}
          style={{ padding: '10px 20px', fontSize: '16px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', width: '100%' }}
        >
          Start Game
        </button>
      </div>
    </div>
  );
};
