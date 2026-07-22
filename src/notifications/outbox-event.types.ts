
export interface CardStatusChangedPayload {
  cardId: number;
  boardId: number;

  assigneeEmail: string;
  assigneeName: string;

  statusChanged: boolean;
  titleChanged: boolean;

  oldStatus: string;
  newStatus: string;

  oldTitle: string;
  newTitle: string;
}