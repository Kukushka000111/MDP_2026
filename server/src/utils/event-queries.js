const ORGANIZER_JOIN = `
  JOIN users u ON u.id = e.created_by
  LEFT JOIN (
    SELECT created_by, COUNT(*)::int AS organizer_events_count
    FROM events
    WHERE moderation_status IN ('APPROVED', 'ARCHIVED')
    GROUP BY created_by
  ) org_stats ON org_stats.created_by = e.created_by
`;

const ORGANIZER_SELECT = `
  u.avatar_url AS organizer_avatar_url,
  u.created_at AS organizer_member_since,
  COALESCE(org_stats.organizer_events_count, 0) AS organizer_events_count,
  (
    u.is_phone_verified = TRUE
    OR u.role IN ('ADMIN', 'MODERATOR')
  ) AS organizer_verified
`;

const REVIEWS_STATS_SUBQUERY = `
  SELECT
    event_id,
    ROUND(AVG(rating)::numeric, 1)::float AS rating_avg,
    COUNT(*)::int AS reviews_count
  FROM reviews
  GROUP BY event_id
`;

module.exports = {
  ORGANIZER_JOIN,
  ORGANIZER_SELECT,
  REVIEWS_STATS_SUBQUERY
};
