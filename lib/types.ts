export type ItemStatus = "open" | "in_progress" | "resolved" | "closed" | "pending" | "approved" | "rejected" | string;

export type Item = {
  id: string;
  module: string;
  owner_id: string;
  owner_name: string;
  title: string;
  description: string;
  category: string;
  location: string;
  status: ItemStatus;
  data: Record<string, any>;
  created_at: string;
  updated_at?: string;
};

export type NewItem = Partial<Omit<Item, "id" | "created_at">> & {
  module: string;
  title: string;
};

export type UserRole = "user" | "admin";

export type AppUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  verified: boolean;
  bio?: string;
  created_at?: string;
};

export type Bookmark = {
  path: string;
  label: string;
  created_at: string;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
};

export type ActivityEntry = {
  text: string;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  display_name: string;
  role: UserRole;
  verified: boolean;
  bio: string;
  created_at?: string;
};
