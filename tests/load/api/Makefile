.PHONY: test-run test-run-with-dashboard

test-run:
		k6 run -e TOKEN="$OPENHUB_USER_ID" initial.ts

test-run-with-dashboard:
		K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=800ms K6_WEB_DASHBOARD_EXPORT=report_with_redis_2.html k6 run -e TOKEN="$$OPENHUB_USER_ID" initial.ts
