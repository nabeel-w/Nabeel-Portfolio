"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  startTransition,
  use,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/features/admin/schemas";
import { cn } from "@/lib/utils";

const FormContext = createContext<{ state: ActionState; pending: boolean }>({ state: null, pending: false });
export const useAdminForm = () => use(FormContext);

type Props = {
  action: (previous: ActionState, form: FormData) => Promise<ActionState>;
  version?: string;
  children: ReactNode;
  className?: string;
};

/** Keeps what was typed when saving fails, saves on Cmd/Ctrl+S, and warns before unsaved work is lost. */
export function AdminForm({ action, version, children, className }: Props) {
  const [state, submit, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (state?.ok) dirty.current = false;
    else if (state) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => dirty.current && event.preventDefault();
    const save = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey) || !form.current?.contains(document.activeElement)) return;
      event.preventDefault();
      form.current.requestSubmit(form.current.querySelector<HTMLButtonElement>("button[data-save]"));
    };
    addEventListener("beforeunload", warn);
    addEventListener("keydown", save);
    return () => {
      removeEventListener("beforeunload", warn);
      removeEventListener("keydown", save);
    };
  }, []);

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={form}
        noValidate
        className={className}
        onInput={() => (dirty.current = true)}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
          startTransition(() => submit(data));
        }}
      >
        {version && <input type="hidden" name="version" value={state?.version ?? version} />}
        {children}
      </form>
    </FormContext>
  );
}

export function FormStatus() {
  const { state, pending } = useAdminForm();
  return (
    <p role="status" className={cn("min-h-6 text-base", !pending && state && !state.ok && "text-destructive")}>
      {pending ? "Saving…" : state?.message}
    </p>
  );
}

export function SubmitButton({ className, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useAdminForm();
  return <Button type="submit" disabled={pending} className={cn("h-11 px-5 text-base", className)} {...props} />;
}

type FieldProps = { name: string; label: string; hint?: ReactNode; className?: string };

function useField(name: string, hint: ReactNode) {
  const id = useId();
  const error = useAdminForm().state?.errors?.[name];
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return { id, error, control: { id, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy } };
}

function FieldShell({
  id,
  label,
  hint,
  error,
  className,
  children,
}: { id: string; error?: string; children: ReactNode } & Omit<FieldProps, "name">) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id} className="text-base">
        {label}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-[0.9375rem] leading-snug text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[0.9375rem] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ name, label, hint, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const field = useField(name, hint);
  return (
    <FieldShell {...{ label, hint, className }} id={field.id} error={field.error}>
      <Input className="h-11 text-base md:text-base" {...props} {...field.control} />
    </FieldShell>
  );
}

export function TextArea({ name, label, hint, className, ...props }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const field = useField(name, hint);
  return (
    <FieldShell {...{ label, hint, className }} id={field.id} error={field.error}>
      <Textarea className="text-base md:text-base" {...props} {...field.control} />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  hint,
  className,
  options,
  ...props
}: FieldProps & { options: [value: string, label: string][]; defaultValue?: string }) {
  const field = useField(name, hint);
  return (
    <FieldShell {...{ label, hint, className }} id={field.id} error={field.error}>
      <NativeSelect className="w-full [&_select]:h-11 [&_select]:text-base" {...props} {...field.control}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </NativeSelect>
    </FieldShell>
  );
}

export function CheckField({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-accent-ink" />
      {label}
    </label>
  );
}

/** Shows local time and sends UTC, so a post goes out when its author meant it to. */
export function DateTimeField({ name, label, hint, defaultValue }: FieldProps & { defaultValue?: string }) {
  const field = useField(name, hint);
  const [value, setValue] = useState(defaultValue ?? "");
  const [local, setLocal] = useState("");
  useEffect(() => {
    if (!defaultValue) return;
    const date = new Date(defaultValue);
    // Only the browser knows the reader's time zone, so this waits until after hydration
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
  }, [defaultValue]);
  return (
    <FieldShell {...{ label, hint }} id={field.id} error={field.error}>
      <Input
        type="datetime-local"
        className="h-11 text-base md:text-base"
        {...field.control}
        name={undefined}
        value={local}
        onChange={(event) => {
          setLocal(event.target.value);
          setValue(event.target.value ? new Date(event.target.value).toISOString() : "");
        }}
      />
      <input type="hidden" name={name} value={value} />
    </FieldShell>
  );
}

/** Asks once more in place, without a pop-up. */
export function DeleteButton({ action, id, what }: { action: (form: FormData) => Promise<void>; id: string; what: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Button variant="destructive" className="h-11 px-4 text-base" onClick={() => setAsking(true)}>
        Delete this {what}
      </Button>
    );
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <span>This can&rsquo;t be undone.</span>
      <Button type="submit" variant="destructive" className="h-11 px-4 text-base">
        Delete for good
      </Button>
      <Button variant="outline" className="h-11 px-4 text-base" autoFocus onClick={() => setAsking(false)}>
        Keep it
      </Button>
    </form>
  );
}
