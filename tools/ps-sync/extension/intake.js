'use strict';
// What the PMO's ps-intake function answers (supabase/functions/ps-intake): {ok, state, accepted_count, snapshot_id}.
// state: staged = kept in the PMO inbox; unchanged = the PMO already has exactly these figures.
function intakeReceipt(response, payload) {
  if(response?.ok!==true || response.snapshot_id!==payload.snapshot_id || !['staged','unchanged'].includes(response.state) ||
      response.accepted_count!==payload.record_count) throw Error('The PMO Portal answered, but did not confirm all rows. Please send again.');
  return response.state;
}
