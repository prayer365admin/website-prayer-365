-- P365-VOICE-02: keep the provider's own refusal text (status + body) so an
-- operator can see why ElevenLabs rejected a registration without log access.
ALTER TABLE "voice_profiles" ADD COLUMN IF NOT EXISTS "last_error_detail" TEXT;
