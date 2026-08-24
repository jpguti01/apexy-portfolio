import { ReviewCard } from "./review-card";
import type { DoctorReviewItem } from "@/lib/marketplace/reviews";

export function ReviewList({ reviews }: { reviews: DoctorReviewItem[] }) {
  if (reviews.length === 0) return null;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id}>
          <ReviewCard
            id={r.id}
            displayName={r.display_name}
            stars={r.stars}
            comment={r.comment}
            photoUrl={r.photo_url}
            createdAt={r.created_at}
            replyText={r.reply_text}
            replyCreatedAt={r.reply_created_at}
            doctorName={r.doctor_name}
          />
        </li>
      ))}
    </ul>
  );
}
