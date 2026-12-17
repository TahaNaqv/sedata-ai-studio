# Demo guide

How to present Sedata.AI confidently. Every step below uses features that work in the delivered build.

## Before you present

1. **Open the live site** (https://sedata-ai-studio.stancloud.workers.dev) or run it locally (`bun run dev`, then http://localhost:8080). Use a current Chrome, Edge or Firefox, full screen.
2. **Sign in** with `demo@sedata.ai` / `demo1234`. On the login page, **Fill it in** types them for you.
3. **Start from a clean slate**: open the account menu (top right) and choose **Reset demo data**. This restores the sample workflows and connections exactly as designed. It keeps your theme choice.
4. **Pick a theme.** Dark looks dramatic on a projector in a dim room. Light is better in a bright room. The sun and moon button is in the top bar.
5. **Do one dry run** of the route you plan to show. Demo data is saved in the browser, so a run you made earlier will still be in the history.
6. **Using a laptop on battery or a shared computer?** If the machine has "reduce motion" switched on, animations are turned off. That is intentional, but you will lose the visual effect. To see them, turn off the system's "reduce motion" or "reduce animation" accessibility setting.

## The five-minute story

Tell it as one story: _"A person describes a task, and a team of AI agents does it."_

### 1. The landing page (30 seconds)

Open the home page. A sample request types itself, then a small workflow draws itself next to it. Point out the three-step "How it works" and the audience tabs (Students, Teachers, Small business, Office). Click **Try the demo**.

### 2. Describe a task (60 seconds)

Choose **New workflow**. Click one of the example prompts, or type your own, for example:

> Turn my lecture notes into a summary and a 10-question quiz.

Press **Generate**. Short progress messages appear ("Understanding your task...", "Choosing agents...", "Connecting steps...") and then the workflow builds itself on the canvas, one step at a time. This is the main "wow" moment, so let it finish before you speak.

### 3. Edit it (60 seconds)

You are now in the **Build** tab.

- Drag a new step from the left palette onto the canvas and connect it by dragging from one step's dot to another's.
- Click a step to edit its name, instructions or model in the right panel.
- Point out the **Saved / Unsaved changes** label, the zoom controls, and the warning if a step is left unconnected.

### 4. Run it (90 seconds)

Open the **Run** tab. Click **Use sample input**, then **Start run**.

- Each step lights up as it works, and the connecting lines animate.
- On the right, the agents "talk": messages, tool calls and results appear as a conversation with names and times.
- When it finishes, the formatted result appears at the bottom left. Use **Copy** to show it can be reused.

### 5. When something goes wrong (60 seconds)

This is the most convincing part for a business audience, because it shows the product is honest about failure.

Go to the **Dashboard** and open **Weekly sales report**. It is marked **Needs attention**. Run it: it fails because Gmail is not connected, and the error says in plain words what happened and what to do. Then go to **Integrations**, connect **Gmail**, return and **run it again**: it succeeds.

You can also switch on **Simulate a failure** in the Run tab of any workflow to make one agent fail on purpose.

## Extra material (use if there is time)

| Show                     | How                                                                                                    | Why it matters                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Multi-agent conversation | Open **Client and Salesman** and run it                                                                | Two agents hand work to each other through a message hub, with a turn limit that stops endless loops |
| Version history          | Open **Lecture notes to study pack**, **Versions** tab, pick two versions to compare, then restore one | Shows nodes added, removed and changed, and a confirmation before restoring                          |
| Saved tests              | Open **Client and Salesman**, **Tests** tab                                                            | Re-check a workflow after every change                                                               |
| Run history              | **Run history** in the sidebar, then open one run                                                      | A step-by-step timeline, with failed steps highlighted                                               |
| Agent library            | **Agents**, open or create an agent                                                                    | Role, instructions, model and tools per agent                                                        |
| Templates                | **Templates**, **Preview**, then **Use template**                                                      | A copy opens in the builder, ready to edit                                                           |
| Light and dark           | The sun and moon button                                                                                | The whole product, including the canvas and notifications, follows the theme                         |
| Phone layout             | Narrow the browser window or open on a phone                                                           | The palette and edit panel become slide-up sheets                                                    |

## Things to know so nothing surprises you

- **Your own requests work, within limits.** The simulated AI matches keywords to the closest sample workflow (study notes, essay grading, customer emails, a client and salesman conversation, support refunds, weekly sales). A request on another topic still works but produces a short, simple generic workflow. For the strongest demo, use topics in the list above.
- **A request must be at least a short sentence.** Very short text asks you to add detail.
- **Runs are scripted.** The same input gives the same story every time. That is what makes the demo reliable.
- **Everything is saved in this browser only.** A colleague on another computer will not see your workflows.
- **Something looks wrong?** Choose **Reset demo data**, refresh, and try again.
- **The page says "Simulated environment".** That is accurate and intentional. Say so up front: it builds trust.

## Questions you may be asked

**Is the AI real?** Not in Phase 1. The screens, editing and flows are real. The AI generation and the runs are simulated so the product can be shown and tested without a backend. Phase 2 connects real models.

**Is the data safe?** In the demo, nothing leaves the browser. There is no server and no real login. Passwords are never stored.

**Which AI models will it support?** The agent editor lists Claude Sonnet, Claude Haiku, GPT mini, Gemini Flash and a local Llama as examples. The final list is a Phase 2 decision.

**Can we use our own apps?** The Integrations page shows the pattern with sample apps (Gmail, Google Sheets, Shopify, Slack, Google Docs, Notion, Google Calendar and Web Search). Each real connection is built in Phase 2.
