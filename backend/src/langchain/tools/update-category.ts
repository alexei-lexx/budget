import { createUpdateCategoryTool as createMastraUpdateCategoryTool } from "../../mastra/tools/update-category";
import { CategoryService } from "../../ports/services/category-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createUpdateCategoryTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) => toLangChainTool(createMastraUpdateCategoryTool({ categoryService }));
