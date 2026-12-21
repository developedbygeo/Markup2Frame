export interface McpLaunch {
  command: string;
  args: string[];
  appPath: string;
}

export interface McpSnippet {
  id: string;
  agent: string;
  where: string;
  text: string;
}
