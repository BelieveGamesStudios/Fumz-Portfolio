-- Add publish status to projects table
alter table public.projects
  add column if not exists status text not null default 'published'
  check (status in ('draft', 'published'));

comment on column public.projects.status is 'Visibility state of the project: draft or published';
