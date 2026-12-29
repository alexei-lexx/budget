import {
  avgTool as mastraAvgTool,
  calculateTool as mastraCalculateTool,
  sumTool as mastraSumTool,
} from "../../mastra/tools/math";
import { toLangChainTool } from "./to-langchain-tool";

export const sumTool = toLangChainTool(mastraSumTool);

export const avgTool = toLangChainTool(mastraAvgTool);

export const calculateTool = toLangChainTool(mastraCalculateTool);
