export const onRequest: PagesFunction = async (context) => {
  const url = new URL(context.request.url);

  const targetUrl = new URL(
    url.pathname + url.search,
    'https://chat-app-backend-txzl.onrender.com'
  );

  return fetch(new Request(targetUrl, context.request));
};
