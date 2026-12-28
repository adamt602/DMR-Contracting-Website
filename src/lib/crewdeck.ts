import { getCollection, getEntry, render } from 'astro:content';

export type PolicyId = 'privacy' | 'terms';

const UNRESOLVED_MARKER = '[TO CONFIRM';

/** Drafts are visible in `npm run dev`, or in a build made with SHOW_POLICY_DRAFTS=true. */
const showDrafts = import.meta.env.DEV || process.env.SHOW_POLICY_DRAFTS === 'true';

/** Loads a policy. `Content` is undefined when the draft must not be shown to visitors. */
export async function getPolicy(id: PolicyId) {
  const entry = await getEntry('crewdeckPolicies', id);
  if (!entry) throw new Error(`Missing CrewDeck policy: ${id}`);

  const { title, description, status, effectiveDate } = entry.data;
  const approved = status === 'approved';
  if (approved && (!effectiveDate || entry.body?.includes(UNRESOLVED_MARKER))) {
    throw new Error(
      `CrewDeck ${id} is marked approved but has no effectiveDate or still contains "${UNRESOLVED_MARKER}".`,
    );
  }

  const Content = approved || showDrafts ? (await render(entry)).Content : undefined;
  return { title, description, approved, effectiveDate, Content };
}

export async function getApprovedPolicyIds(): Promise<string[]> {
  const approved = await getCollection(
    'crewdeckPolicies',
    ({ data }) => data.status === 'approved',
  );
  return approved.map(({ id }) => id).sort();
}
