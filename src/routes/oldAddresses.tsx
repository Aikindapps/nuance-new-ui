import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useActors } from "../contexts/useActors";
import { ArticleLoadingShell } from "../features/article/sections/ArticleLoadingShell";

// Addresses of the old app. Each one opens its new page; every redirect
// replaces the history entry so Back skips the old address. Spread into
// appRoutes in main.tsx. React Router ranks the static segments here above
// /:handle, /:handle/:postIdAndBucket/:slug and /publication/:h/:category.

function normalizeHandle(raw: string): string {
  return raw.replace(/^@/, "").toLowerCase();
}

function redirect(to: string) {
  return <Navigate to={to} replace />;
}

// eslint-disable-next-line react-refresh/only-export-components
function UserRedirect() {
  const { handle = "" } = useParams();
  return redirect(`/${encodeURIComponent(normalizeHandle(handle))}`);
}

// eslint-disable-next-line react-refresh/only-export-components
function PublicationRedirect({ to }: { to: string }) {
  const { handle = "", h = "" } = useParams();
  const pub = encodeURIComponent(normalizeHandle(handle || h));
  return redirect(`/publication/${pub}${to}`);
}

// The old edit link carries only the post id; the new editor also needs the
// bucket canister, so look it up first.
// eslint-disable-next-line react-refresh/only-export-components
function ArticleEditRedirect() {
  const { postId = "" } = useParams();
  const { getPostKeyProperties } = useActors();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPostKeyProperties(postId)
      .then((res) => {
        const bucket = res.__kind__ === "ok" ? res.ok.bucketCanisterId : "";
        if (!cancelled) {
          setTarget(
            bucket
              ? `/write/${encodeURIComponent(postId)}-${bucket}`
              : "/my-articles",
          );
        }
      })
      .catch(() => {
        if (!cancelled) setTarget("/my-articles");
      });
    return () => {
      cancelled = true;
    };
  }, [getPostKeyProperties, postId]);

  return target ? redirect(target) : <ArticleLoadingShell />;
}

const to = (path: string, target: string) => ({
  path,
  element: redirect(target),
});

export const oldAddressRoutes = [
  { path: "/user/:handle", element: <UserRedirect /> },
  to("/my-profile", "/profile"),
  to("/my-profile/edit", "/profile/edit"),
  to("/my-profile/articles", "/my-articles"),
  to("/my-profile/published", "/my-articles"),
  to("/my-profile/submitted-for-review", "/my-articles"),
  to("/my-profile/planned", "/my-articles"),
  to("/my-profile/topics", "/activity/topics"),
  to("/my-profile/following", "/activity/following"),
  to("/my-profile/followers", "/activity/followers"),
  to("/my-profile/subscriptions", "/activity/subscriptions"),
  to("/my-profile/subscribers", "/activity/subscribers"),
  to("/my-profile/wallet", "/wallet"),
  {
    path: "/my-profile/publications/:handle",
    element: <PublicationRedirect to="/manage/articles" />,
  },
  to("/article/new", "/write"),
  { path: "/article/edit/:postId", element: <ArticleEditRedirect /> },
  {
    path: "/publication/edit/:handle",
    element: <PublicationRedirect to="/manage/settings" />,
  },
  { path: "/publication/:h/subscription", element: <PublicationRedirect to="" /> },
  to("/register", "/"),
  to("/timed-out", "/"),
  to("/metrics", "/"),
];
