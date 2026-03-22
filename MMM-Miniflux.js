Module.register("MMM-Miniflux", {
	defaults: {
		baseUrl: "",
		apiKey: "",
		updateInterval: 5 * 60 * 1000,
		maxItems: 10,
		onlyUnread: true,
		showDescription: true,
		showPublishDate: true,
		showSourceTitle: true,
		truncateDescription: 100,
		animationSpeed: 1000,
	},

	start() {
		this.entries = [];
		this.loaded = false;
		this.error = null;
		this.sendSocketNotification("SET_CONFIG", this.config);
	},

	getStyles() {
		return ["MMM-Miniflux.css"];
	},

	getDom() {
		const wrapper = document.createElement("div");
		wrapper.className = "mmm-miniflux";

		if (this.error) {
			wrapper.innerHTML = `<div class="dimmed light small">${this.error}</div>`;
			return wrapper;
		}

		if (!this.loaded) {
			wrapper.innerHTML = '<div class="dimmed light small">Loading...</div>';
			return wrapper;
		}

		if (this.entries.length === 0) {
			wrapper.innerHTML = '<div class="dimmed light small">No entries</div>';
			return wrapper;
		}

		for (const entry of this.entries) {
			const item = document.createElement("div");
			item.className = "mmm-miniflux-item";

			const title = document.createElement("div");
			title.className = "mmm-miniflux-title bright small";
			title.textContent = entry.title;
			item.appendChild(title);

			const meta = document.createElement("div");
			meta.className = "mmm-miniflux-meta dimmed xsmall";
			const parts = [];
			if (this.config.showSourceTitle && entry.feed?.title) {
				parts.push(entry.feed.title);
			}
			if (this.config.showPublishDate && entry.published_at) {
				parts.push(this.formatDate(entry.published_at));
			}
			if (parts.length > 0) {
				meta.textContent = parts.join(" · ");
				item.appendChild(meta);
			}

			if (this.config.showDescription && entry.description) {
				const desc = document.createElement("div");
				desc.className = "mmm-miniflux-description dimmed xsmall";
				let text = entry.description;
				if (this.config.truncateDescription > 0 && text.length > this.config.truncateDescription) {
					text = text.substring(0, this.config.truncateDescription) + "…";
				}
				desc.textContent = text;
				item.appendChild(desc);
			}

			wrapper.appendChild(item);
		}

		return wrapper;
	},

	socketNotificationReceived(notification, payload) {
		if (notification === "ENTRIES_RESULT") {
			this.entries = payload.entries || [];
			this.loaded = true;
			this.error = null;
			this.updateDom(this.config.animationSpeed);
		} else if (notification === "FETCH_ERROR") {
			this.error = payload;
			this.updateDom(this.config.animationSpeed);
		}
	},
	formatDate(isoString) {
		const diff = Date.now() - new Date(isoString).getTime();
		const minutes = Math.floor(diff / 60000);
		if (minutes < 1) return "just now";
		if (minutes < 60) return `${minutes}m ago`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `${hours}h ago`;
		const days = Math.floor(hours / 24);
		return `${days}d ago`;
	},
});
