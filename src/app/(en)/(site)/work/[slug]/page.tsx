import { getProjects } from "@/features/content/queries";
import { projectMetadata, ProjectView } from "@/views/project";

type Props = PageProps<"/work/[slug]">;

export async function generateStaticParams() {
  return (await getProjects("en")).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  return projectMetadata((await params).slug, "en");
}

export default async function Page({ params }: Props) {
  return <ProjectView slug={(await params).slug} locale="en" />;
}
