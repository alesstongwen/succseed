-- Allow all co-parents (not just owner) to read and add propagation updates.

alter table propagation_updates enable row level security;

drop policy if exists "prop_updates_select" on propagation_updates;
create policy "prop_updates_select" on propagation_updates for select
  using (auth_is_propagation_caretaker(propagation_id));

drop policy if exists "prop_updates_insert" on propagation_updates;
create policy "prop_updates_insert" on propagation_updates for insert
  with check (auth_is_propagation_caretaker(propagation_id));

drop policy if exists "prop_updates_delete" on propagation_updates;
create policy "prop_updates_delete" on propagation_updates for delete
  using (logged_by = auth.uid());
