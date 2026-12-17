import { User } from "../../models/user";
import { Id } from "../../types/id";

export interface UserRepository {
  findOneByEmail(email: string): Promise<User | null>;
  findOneByMcpToken(mcpToken: string): Promise<User | null>;
  findOneById(id: Id): Promise<User | null>;
  findMany(): Promise<User[]>;
  create(user: Readonly<User>): Promise<void>;
  update(user: Readonly<User>): Promise<void>;
}
