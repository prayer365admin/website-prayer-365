DROP INDEX "general_prayers_slug_key";
DROP INDEX "general_prayers_sequence_key";
CREATE UNIQUE INDEX "general_prayers_sequence_language_code_key" ON "general_prayers"("sequence", "language_code");
CREATE UNIQUE INDEX "general_prayers_slug_language_code_key" ON "general_prayers"("slug", "language_code");
