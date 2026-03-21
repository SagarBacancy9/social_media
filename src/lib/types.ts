export type MetricCard = {
  title: string;
  value: string;
  delta: string;
  trend: "up" | "down" | "flat";
};

export type ScheduledPost = {
  id: string;
  platform: string;
  handle: string;
  time: string;
  status: "scheduled" | "draft" | "published";
  content: string;
};

export type MediaAsset = {
  id: string;
  title: string;
  url: string;
  type: "image" | "video";
  tags: string[];
  owner: string;
};

export type TeamActivity = {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
};
