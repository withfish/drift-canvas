import styles from "@/app/page.module.css";
import { CodePortraitStudio } from "@/components/home/CodePortraitStudio";
import { HomeHero } from "@/components/home/HomeHero";
import {
  parseStudioStateFromSearchParamRecord,
  type StudioSearchParams,
} from "@/lib/codePortraitStudioPreset";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<StudioSearchParams> | StudioSearchParams;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const initialStudio = parseStudioStateFromSearchParamRecord(resolvedSearchParams);

  return (
    <main className={styles.page}>
      <section className={styles.heroSection}>
        <HomeHero />
        <CodePortraitStudio className={styles.canvasPanel} initialStudio={initialStudio} />
      </section>
    </main>
  );
}
