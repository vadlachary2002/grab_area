import React, { useEffect, useState } from 'react';
import { GoogleMap, Polyline, Marker, Polygon } from '@react-google-maps/api';
import { useSocket } from '../../context/SocketContext';

// Container style
const containerStyle = {
  width: '100vw',
  height: '100vh'
};

// Default center
const defaultCenter = {
  lat: -34.397,
  lng: 150.644
};

interface GameMapProps {
  gameId: string;
  playerId: string;
}

export const GameMap: React.FC<GameMapProps> = ({ gameId, playerId }) => {
  const { socket } = useSocket();
  const [center, setCenter] = useState(defaultCenter);
  const [players, setPlayers] = useState<any>({});
  const [watchId, setWatchId] = useState<number | null>(null);

  // Initial Location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCenter({ lat: latitude, lng: longitude });
        },
        () => console.error("Error getting location")
      );
    }
  }, []);

  // Tracking Loop
  useEffect(() => {
    if (!socket || !gameId) return;

    socket.on('game_state_update', (data: { players: any }) => {
      setPlayers(data.players);
    });

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCenter({ lat: latitude, lng: longitude });

        socket.emit('update_location', {
          gameId,
          playerId,
          lat: latitude,
          lng: longitude
        });
      },
      (err) => console.error(err),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );
    setWatchId(id);

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      socket.off('game_state_update');
    };
  }, [socket, gameId, playerId]);

  // Safe check for google object
  if (!window.google) return <div style={{ color: 'white' }}>Loading Map Scripts...</div>;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={18}
      options={{ disableDefaultUI: true, mapTypeId: 'satellite' }}
    >
      {Object.values(players).map((p: any) => (
        <React.Fragment key={p.id}>
          {/* Territory Polygons */}
          {p.territory && p.territory.map((polyPath: any, idx: number) => (
            <Polygon
              key={`${p.id}-poly-${idx}`}
              paths={polyPath}
              options={{
                fillColor: p.color,
                fillOpacity: 0.4,
                strokeColor: p.color,
                strokeOpacity: 0.8,
                strokeWeight: 2,
              }}
            />
          ))}

          {/* Trail */}
          <Polyline
            path={p.trail}
            options={{ strokeColor: p.color, strokeOpacity: 1.0, strokeWeight: 4 }}
          />
          {/* Current Position Marker */}
          <Marker
            position={p.trail[p.trail.length - 1]}
            label={p.id === playerId ? "ME" : "ENEMY"}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: 5,
              fillColor: p.color,
              fillOpacity: 1,
              strokeWeight: 0
            }}
          />
        </React.Fragment>
      ))}
    </GoogleMap>
  );
};
