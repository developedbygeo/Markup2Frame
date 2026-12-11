import type { LocalModel } from "@/types";
import { callBackend } from "./call-backend";

export function listLocalModels(endpoint: string): Promise<LocalModel[]> {
  return callBackend<LocalModel[]>("local_models_list", { endpoint });
}
