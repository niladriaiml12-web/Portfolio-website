import { CaseFile } from "@/ui/CaseFile";
import { FileDialog } from "@/ui/FileDialog";

export default async function OpenFile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <FileDialog>
      <CaseFile slug={slug} overWall />
    </FileDialog>
  );
}
