export interface GithubIssue {
  id: number; 
  number: number; 
  title: string;
  body: string | null;
  html_url: string;
  pull_request?: unknown; 
}