import { projectIds, sitePage } from "@/lib/site-page";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => projectIds.map((slug) => ({ slug }));
export const GET = (_: Request, { params }: { params: { slug: string } }) => sitePage(`/work/${params.slug}`);
