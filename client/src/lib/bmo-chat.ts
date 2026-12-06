/** One message passed to the BMO Brain, shared by chat and vision panels. */
export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}
