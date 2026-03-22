const NodeHelper = require("node_helper");

module.exports = NodeHelper.create({
	start() {
		this.config = null;
		this.timer = null;
	},

	socketNotificationReceived(notification, payload) {
		if (notification === "SET_CONFIG") {
			this.config = payload;
			this.fetchEntries();
		}
	},

	async fetchEntries() {
		if (!this.config?.baseUrl || !this.config?.apiKey) {
			this.sendSocketNotification("FETCH_ERROR", "Missing baseUrl or apiKey");
			return;
		}

		const params = new URLSearchParams({
			order: "published_at",
			direction: "desc",
			limit: String(this.config.maxItems),
		});
		if (this.config.onlyUnread) {
			params.set("status", "unread");
		}

		const url = `${this.config.baseUrl.replace(/\/+$/, "")}/v1/entries?${params}`;

		try {
			const res = await fetch(url, {
				headers: { "X-Auth-Token": this.config.apiKey },
			});
			if (!res.ok) {
				throw new Error(`HTTP ${res.status}`);
			}
			const data = await res.json();
			const entries = (data.entries || []).map((e) => ({
				id: e.id,
				title: e.title,
				url: e.url,
				published_at: e.published_at,
				status: e.status,
				description: this.stripHtml(e.content || ""),
				feed: e.feed ? { title: e.feed.title } : null,
			}));
			this.sendSocketNotification("ENTRIES_RESULT", { entries });
		} catch (err) {
			console.error("[MMM-Miniflux]", err.message);
			this.sendSocketNotification("FETCH_ERROR", err.message);
		}

		this.scheduleNext();
	},

	scheduleNext() {
		clearTimeout(this.timer);
		this.timer = setTimeout(() => {
			this.fetchEntries();
		}, this.config.updateInterval);
	},

	stripHtml(html) {
		return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
	},
});
