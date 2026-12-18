import { Result } from "effect";
import {
  Category,
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../../models/category";
import { EntityScope } from "../../types/entity-scope";
import { Id } from "../../types/id";

export interface CategoryService {
  findMany(
    userId: Id,
    filters: { scope: EntityScope; type?: CategoryType },
  ): Promise<Result.Result<Category[], string>>;
  create(input: CreateCategoryInput): Promise<Result.Result<Category, string>>;
  update(params: {
    id: Id;
    userId: Id;
    input: UpdateCategoryInput;
  }): Promise<Result.Result<Category, string>>;
  delete(params: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Category, string>>;
}
