import { getProjects } from "@/features/content/queries";
import { projectMetadata, ProjectView } from "@/views/project";

type Props = PageProps<"/de/work/[slug]">;

export async function generateStaticParams() {
  return (await getProjects("de")).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  return projectMetadata((await params).slug, "de");
}

export default async function Page({ params }: Props) {
  return <ProjectView slug={(await params).slug} locale="de" />;
}
