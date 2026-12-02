-- Business-minute facts are computed by the tested calendar, then independently aggregated here.
SELECT COUNT(*) AS tickets, COALESCE(SUM(is_active),0) AS active,
COALESCE(SUM(status='pending_customer'),0) AS pending,
COALESCE(SUM(is_active=1 AND agent IS NULL),0) AS unassigned,
COALESCE(SUM(is_response_assessable),0) AS responseAssessable,
COALESCE(SUM(is_response_met),0) AS responseMet,
COALESCE(SUM(is_resolution_assessable),0) AS resolutionAssessable,
COALESCE(SUM(is_resolution_met),0) AS resolutionMet,
COALESCE(SUM(is_escalated),0) AS escalated,
COALESCE(SUM(is_active=0),0) AS resolved,
COALESCE(AVG(CASE WHEN is_active=0 THEN resolution_minutes END),0) AS averageResolutionMinutes,
COALESCE(SUM(ever_resolved),0) AS everResolved,
COALESCE(SUM(reopened),0) AS reopened
FROM facts;
