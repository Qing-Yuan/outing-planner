import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { primaryButton } from "@/components/ui";

// Shown when a page calls notFound() (e.g. a group you've left, or a month
// that hasn't been opened) and for any URL that doesn't match a route.
export default function NotFound() {
  return (
    <StatusPage
      title="Group or month not found"
      actions={
        <Link href="/" className={`${primaryButton} inline-flex items-center`}>
          Back to your groups
        </Link>
      }
    >
      <p>
        It may have been removed, you may have left the group, or the link is out of date.
      </p>
    </StatusPage>
  );
}
