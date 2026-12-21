import { Result } from "effect";
import {
  Category,
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../../models/category";
import { DateString } from "../../types/date-string";
import { EntityScope } from "../../types/entity-scope";
import { Id } from "../../types/id";

export interface CategoryWithKeywords {
  category: Category;
  keywords: string[];
}

export interface CategoryService {
  findManyWithKeywords(params: {
    userId: Id;
    scope: EntityScope;
    today: DateString;
    // Only tests pass the limits, to use small values.
    lookbackDays?: number;
    maxKeywordsPerCategory?: number;
  }): Promise<Result.Result<CategoryWithKeywords[], string>>;
  findMany(
    userId: Id,
    filters: { scope: EntityScope; type?: CategoryType },
  ): Promise<Result.Result<Category[], string>>;
  findManyWithArchivedByIds(params: {
    userId: Id;
    ids: readonly Id[];
  }): Promise<Result.Result<Category[], string>>;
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
