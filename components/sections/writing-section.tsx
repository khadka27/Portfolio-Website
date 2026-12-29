import NotesAndArticles, { type Article } from "@/components/writing/NotesAndArticles";

type WritingSectionProps = {
  posts: readonly Article[];
  mediumUrl: string;
};

export default function WritingSection({ posts, mediumUrl }: WritingSectionProps) {
  return <NotesAndArticles id="writing" posts={posts} mediumUrl={mediumUrl} />;
}
