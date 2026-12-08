# Release gates — private pilot only
- [ ] Separate Supabase staging project; apply schema and hardening SQL.
- [ ] Test two organizations with separate users: cross-org reads and writes denied, viewer writes denied, removed staff denied, concurrent revision conflict rejected.
- [ ] Verify account deletion and organization deletion process, retention and video backup/recovery; no self-service cloud deletion yet.
- [ ] Test on iOS Safari and Android Chrome, including storage exhaustion, offline and video playback.
- [ ] Configure AI server credentials, budget and rate limits; test unauthorized requests and fictional evidence only.
- [ ] Establish youth privacy, consent, retention and incident response policies; independent security review.
- [ ] Implement authenticated Stripe checkout, signed webhook verification, server-side entitlements and cancellation before charging.
- [ ] Verify trademark/domain and publish accurate terms and privacy notice.
- [ ] Obtain pilot coach feedback and resolve critical defects.
