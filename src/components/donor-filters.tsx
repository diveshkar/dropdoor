"use client";

import Form from "next/form";
import { useRef } from "react";
import { AREAS } from "@/lib/areas";
import type { DashboardFilters } from "@/lib/dashboard";
import { SearchIcon } from "./icons";

/** One row: search, area, status. Search runs on Enter or the button; the dropdowns apply as soon as they change. */
export function DonorFilters({ filters }: { filters: DashboardFilters }) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <Form ref={formRef} action="/admin" className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
      {filters.group && <input type="hidden" name="group" value={filters.group} />}

      <div className="relative col-span-2 md:col-span-1">
        <label htmlFor="q" className="sr-only">
          Search by name or phone number
        </label>
        <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Name or phone"
          autoComplete="off"
          className="input pl-10"
        />
      </div>

      <div>
        <label htmlFor="area" className="sr-only">
          Area
        </label>
        <select id="area" name="area" defaultValue={filters.area ?? ""} onChange={submit} className="input">
          <option value="">All areas</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="status" className="sr-only">
          Status
        </label>
        <select id="status" name="status" defaultValue={filters.status ?? ""} onChange={submit} className="input">
          <option value="">Any status</option>
          <option value="ready">Ready now</option>
          <option value="cooling">Waiting 4 months</option>
          <option value="unavailable">Marked unavailable</option>
        </select>
      </div>

      <button type="submit" className="button button-small max-md:!hidden" style={{ minHeight: "3rem" }}>
        Search
      </button>
    </Form>
  );
}
