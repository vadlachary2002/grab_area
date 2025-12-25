import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../user/user.entity';
import { GameSession } from './game-session.entity';

@Entity('game_players')
export class GamePlayer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  user_id: string;

  @ManyToOne(() => GameSession, (session: GameSession) => session.players)
  @JoinColumn({ name: 'game_id' })
  game: GameSession;

  @Column()
  game_id: string;

  @Column({ default: '#000000' })
  color: string;

  @Column({ type: 'float', default: 0 })
  score: number;

  @Column({ default: false })
  is_eliminated: boolean;
}
