import React, { useEffect, useState } from 'react';
import { SocketProvider, useSocket } from './context/SocketContext';
import { Home } from './components/Home';
import { GameMap } from './components/Map/GameMap';
import { LoadScript } from '@react-google-maps/api';

const Main: React.FC = () => {
  const { socket } = useSocket();
  const [gameData, setGameData] = useState<{ gameId: string, playerId: string } | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('game_joined', (data: { gameId: string, playerId: string }) => {
      setGameData(data);
    });

    return () => {
      socket.off('game_joined');
    };
  }, [socket]);

  return (
    <>
      {!gameData ? <Home /> : <GameMap gameId={gameData.gameId} playerId={gameData.playerId} />}
    </>
  );
};

export default function App() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY || '';

  return (
    <SocketProvider>
      <LoadScript googleMapsApiKey={apiKey}>
        <Main />
      </LoadScript>
    </SocketProvider>
  );
}
