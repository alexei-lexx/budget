import { createCreateCategoryTool as createMastraCreateCategoryTool } from "../../mastra/tools/create-category";
import { CategoryService } from "../../ports/services/category-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createCreateCategoryTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) => toLangChainTool(createMastraCreateCategoryTool({ categoryService }));
