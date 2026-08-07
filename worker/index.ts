export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === "www.telosenergy.co.uk") {
      url.hostname = "telosenergy.co.uk";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 308);
    }

    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.toString(), 308);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
