import { Dialog } from "@base-ui/react/dialog";
import { Command } from "cmdk";
import { Hammer, Search } from "lucide-react";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { stages } from "../shared/roadmap.ts";

const SearchContext = createContext<() => void>(() => undefined);

const PAGES = [
	{ to: "/", title: "Home and the ladder" },
	{ to: "/learn", title: "Overview" },
	{ to: "/learn/library", title: "Videos and reading" },
];

/** Search across every page, opened with Cmd+K or a SearchButton. */
export function SearchProvider({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false);
	const [, navigate] = useLocation();

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
				event.preventDefault();
				setOpen((value) => !value);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	const go = (to: string) => {
		setOpen(false);
		navigate(to);
	};

	return (
		<SearchContext value={() => setOpen(true)}>
			{children}
			<Dialog.Root open={open} onOpenChange={setOpen}>
				<Dialog.Portal>
					<Dialog.Backdrop className="search-backdrop" />
					<Dialog.Popup className="search-menu">
						<Dialog.Title className="visually-hidden">Search the course</Dialog.Title>
						<Command loop>
							<div className="search-field">
								<Search size={20} aria-hidden="true" />
								<Command.Input placeholder="Search lessons and projects" autoFocus />
								<kbd>esc</kbd>
							</div>
							<Command.List>
								<Command.Empty>Nothing matches. Try a tool name, like “Pydantic”.</Command.Empty>
								<Command.Group heading="Pages">
									{PAGES.map((page) => (
										<Command.Item key={page.to} value={page.title} onSelect={() => go(page.to)}>
											{page.title}
										</Command.Item>
									))}
								</Command.Group>
								{stages.map((stage, index) => (
									<Command.Group
										key={stage.id}
										heading={`${index + 1}. ${stage.shortTitle}`}
										className={`tone-${index % 5}`}
									>
										<Command.Item
											value={`${stage.title} module ${stage.id}`}
											onSelect={() => go(`/learn/${stage.id}`)}
										>
											<i />
											{stage.title}
										</Command.Item>
										{stage.topics.map((topic) => (
											<Command.Item
												key={topic.id}
												value={`${topic.title} ${topic.id}`}
												onSelect={() => go(`/learn/${topic.id}`)}
											>
												<i />
												{topic.title}
											</Command.Item>
										))}
										<Command.Item
											value={`${stage.project.title} project ${stage.id}`}
											onSelect={() => go(`/learn/${stage.id}/project`)}
										>
											<Hammer size={16} aria-hidden="true" />
											{stage.project.title}
										</Command.Item>
									</Command.Group>
								))}
							</Command.List>
						</Command>
					</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		</SearchContext>
	);
}

const isMac = navigator.userAgent.includes("Mac");

export function SearchButton() {
	const openSearch = useContext(SearchContext);
	return (
		<button type="button" className="search-button" aria-label="Search" onClick={openSearch}>
			<Search size={18} aria-hidden="true" />
			<span>Search</span>
			<kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
		</button>
	);
}
