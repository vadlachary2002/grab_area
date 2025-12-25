import { Repository } from 'typeorm';
import ormconfig from '../../ormconfig';
import { GameSession, GameStatus } from './game-session.entity';
import { GamePlayer } from './game-player.entity';
import { User } from '../user/user.entity';
import * as turf from '@turf/turf';

// In-memory state for active games (performance)
interface Point {
  lat: number;
  lng: number;
}

interface PlayerState {
  id: string;
  color: string;
  trail: Point[];
  territory: Point[][]; // Array of polygons (each polygon is array of points)
  isEliminated: boolean;
  score: number;
}

interface ActiveGame {
  id: string;
  players: Map<string, PlayerState>;
  startTime: number;
  endTime: number;
}

const activeGames = new Map<string, ActiveGame>();

export class GameService {
  private sessionRepo: Repository<GameSession>;
  private playerRepo: Repository<GamePlayer>;
  private userRepo: Repository<User>;

  constructor() {
    this.sessionRepo = ormconfig.getRepository(GameSession);
    this.playerRepo = ormconfig.getRepository(GamePlayer);
    this.userRepo = ormconfig.getRepository(User);
  }

  async joinGame(userId: string, userName: string | null): Promise<{ gameId: string; playerId: string }> {
    // 1. Find a waiting session or create new one
    let session = await this.sessionRepo.findOne({
      where: { status: GameStatus.WAITING },
      relations: ['players'],
      order: { created_at: 'DESC' } // Fill latest first
    });

    if (!session || (session.players && session.players.length >= 10)) {
      session = new GameSession();
      session.status = GameStatus.WAITING;
      session.start_time = new Date(); // Temp start time logic (lobby)
      session = await this.sessionRepo.save(session);
    }

    // 2. Find or create User
    let user = await this.userRepo.findOneBy({ id: userId });
    // If not found (should be handled by auth, but simplified)
    if (!user) {
      // Fallback or error
    }

    // 3. Create Player
    const player = new GamePlayer();
    player.user_id = userId;
    player.game = session;
    player.color = this.getRandomColor();
    // Save player
    const savedPlayer = await this.playerRepo.save(player);

    // 4. Update memory state if game is active or initializing
    // For now, simple logic: if enough players, user triggers generic "ready"
    return { gameId: session.id, playerId: savedPlayer.id };
  }

  getRandomColor() {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  // Called when socket receives location update
  handleMovement(gameId: string, playerId: string, lat: number, lng: number) {
    let game = activeGames.get(gameId);
    if (!game) {
      // Initialize active game memory if not present (simplified lazy load)
      game = { id: gameId, players: new Map(), startTime: Date.now(), endTime: Date.now() + 600000 };
      activeGames.set(gameId, game);
    }

    let player = game.players.get(playerId);
    if (!player) {
      // Load from DB if needed, simplified:
      player = { id: playerId, color: '#000', trail: [], territory: [], isEliminated: false, score: 0 };
      game.players.set(playerId, player);
    }

    if (player.isEliminated) return;

    // Add point to trail
    const newPoint = { lat, lng };
    player.trail.push(newPoint);

    // Only check for loops if trail has enough points (min 4 for a loop)
    if (player.trail.length > 3) {
      this.checkAndCaptureLoop(player);
    }

    return game;
  }

  checkAndCaptureLoop(player: PlayerState) {
    try {
      // Convert trail to LineString for turf
      const lineCoords = player.trail.map(p => [p.lng, p.lat]); // Turf uses [lng, lat]
      const line = turf.lineString(lineCoords);

      // Check for self-intersections (kinks)
      const kinks = turf.kinks(line);

      if (kinks.features.length > 0) {
        // Found a loop!
        // Simplified Logic: Take the polygon formed by the loop
        // In reality, might need to find WHICH part is the loop.
        // Assuming the latest intersection closes the loop.
        // We can just construct a polygon from the points involved.

        // For prototype: Just convex hull or simple polygon of the trail
        // Better: Split line at intersection.

        // Simplest Robust Approach: Convex Hull of the trail points? No, that's too big.
        // Let's try to just close the line if start ~ end.

        // Let's use the 'kinks' to find split point.
        // But for MVP, let's assume if we intersect, we capture everything in the trail as a polygon 
        // (if valid) and reset trail.

        // Create polygon from trail (closed)
        const polyCoords = [...lineCoords];
        if (polyCoords[0][0] !== polyCoords[polyCoords.length - 1][0] ||
          polyCoords[0][1] !== polyCoords[polyCoords.length - 1][1]) {
          polyCoords.push(polyCoords[0]); // Close it
        }

        const poly = turf.polygon([polyCoords]);
        const area = turf.area(poly); // Square meters

        // Add to territory
        player.territory.push(polyCoords.map(c => ({ lat: c[1], lng: c[0] })));
        player.score += area;

        // Clear trail (start fresh from last point)
        const lastPoint = player.trail[player.trail.length - 1];
        player.trail = [lastPoint];
      }
    } catch (err) {
      console.error("Error processing loop:", err);
      // Fallback: don't crash game
    }
  }

  getGameState(gameId: string) {
    return activeGames.get(gameId);
  }
}
