import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { getChatMediaSignedUrl } from "@/lib/chat-media.functions";

interface ChatAttachmentProps {
  mediaUrl: string;
}

/**
 * One private image of a message, shown through a short-lived signed link.
 * @param {ChatAttachmentProps} props Component props.
 * @param mediaUrl The mediaUrl value.
 * @returns The attachment element.
 */
export function ChatAttachment({ mediaUrl }: ChatAttachmentProps): React.JSX.Element {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ["chat-media", mediaUrl],
    queryFn: () => getChatMediaSignedUrl({ data: { mediaUrl } }),
    staleTime: 1000 * 60 * 3,
  });

  if (data === undefined) {
    return <div className="h-32 w-44 rounded-xl bg-muted/60 animate-pulse mb-1.5" />;
  }

  return (
    <img
      src={data.url}
      alt={t("attachment")}
      loading="lazy"
      decoding="async"
      className="rounded-xl max-h-56 mb-1.5"
    />
  );
}
