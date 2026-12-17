import { Category, CategoryType } from "../../models/category";
import { Id } from "../../types/id";

export interface CategoryRepository {
  findOneById(selector: { id: Id; userId: Id }): Promise<Category | null>;
  findOneWithArchivedById(selector: {
    id: Id;
    userId: Id;
  }): Promise<Category | null>;
  findManyByUserId(
    userId: Id,
    filters?: { type?: CategoryType },
  ): Promise<Category[]>;
  findManyWithArchivedByUserId(userId: Id): Promise<Category[]>;
  findManyWithArchivedByIds(selector: {
    ids: readonly Id[];
    userId: Id;
  }): Promise<Category[]>;
  create(category: Readonly<Category>): Promise<void>;
  update(category: Readonly<Category>): Promise<Category>;
}
