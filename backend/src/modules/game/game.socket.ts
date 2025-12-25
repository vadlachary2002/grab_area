import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import ormconfig from '../../ormconfig';
import { User } from '../user/user.entity';

const gameService = new GameService();
const userRepo = ormconfig.getRepository(User);

export function setupGameHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log('Player connected:', socket.id);

    socket.on('join_game', async (data: { name: string; isGuest: boolean }) => {
      try {
        // Simplified User Creation/Retrieval
        let user = new User();
        user.name = data.name;
        user.is_guest = data.isGuest;
        user.guest_id = data.isGuest ? socket.handshake.address + Math.random() : null; // Simple unqiueness
        // In real app, check DB for existing guest or auth

        const savedUser = await userRepo.save(user);

        const { gameId, playerId } = await gameService.joinGame(savedUser.id, user.name);

        socket.join(gameId);
        socket.emit('game_joined', { gameId, playerId, userId: savedUser.id });

        // Notify others
        io.to(gameId).emit('player_joined', { playerId, name: user.name });

      } catch (err) {
        console.error(err);
        socket.emit('error', 'Failed to join game');
      }
    });

    socket.on('update_location', (data: { gameId: string, playerId: string, lat: number, lng: number }) => {
      const gameState = gameService.handleMovement(data.gameId, data.playerId, data.lat, data.lng);
      if (gameState) {
        // Optimize: Don't send full state every time, but for v1 it's fine
        // Convert Map to array for JSON
        const playersObj: any = {};
        gameState.players.forEach((p, k) => playersObj[k] = p);

        io.to(data.gameId).emit('game_state_update', {
          players: playersObj,
          timeLeft: Math.max(0, (gameState.endTime - Date.now()) / 1000)
        });
      }
    });

    socket.on('disconnect', () => {
      console.log('Player disconnected:', socket.id);
    });
  });
}
