import { getPosts } from "@/features/content/queries";
import { postMetadata, PostView } from "@/views/post";

type Props = PageProps<"/de/blog/[slug]">;

export async function generateStaticParams() {
  return (await getPosts("de")).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  return postMetadata((await params).slug, "de");
}

export default async function Page({ params }: Props) {
  return <PostView slug={(await params).slug} locale="de" />;
}
