import { createGetCategoriesTool as createMastraGetCategoriesTool } from "../../mastra/tools/get-categories";
import { CategoryService } from "../../ports/services/category-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createGetCategoriesTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) => toLangChainTool(createMastraGetCategoriesTool({ categoryService }));
