import { getPosts } from "@/features/content/queries";
import { postMetadata, PostView } from "@/views/post";

type Props = PageProps<"/blog/[slug]">;

export async function generateStaticParams() {
  return (await getPosts("en")).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  return postMetadata((await params).slug, "en");
}

export default async function Page({ params }: Props) {
  return <PostView slug={(await params).slug} locale="en" />;
}
